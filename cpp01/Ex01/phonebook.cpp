/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   phonebook.cpp                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/06/26 15:18:49 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/07/02 23:23:39 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "contact.hpp"
#include "phonebook.hpp"
#include <iostream>
#include <istream>

Phonebook::Phonebook()
{
	id_contact = 0;
}

bool Phonebook::isNumeric(const std::string& str) {
    int i = 0;
	while (str[i]) {
        if (str[i] > '0' && str[i] < '9') {
            return true;
        }
		i++;
    }
    return false;
}

void Phonebook::manage()
{
    add(id_contact);
    if (!std::cin.eof()) 
        id_contact++;
}

void Phonebook::add(int &id_contact)
{

	    std::string commando;
    std::string message[5] = {"nome", "cognome", "nickname", "numero", "segreto"};
    if (id_contact > 7)
        id_contact = 0;

    std::cin.ignore(10000, '\n');
    for (int i = 0; i < 5; i++)
    {
        commando.clear();
        while (commando.empty())
        {
            std::cout << "Inserisci il " << message[i] << std::endl;
            std::cout << "->";
            if (!std::getline(std::cin, commando))
            {
                if (std::cin.eof())
                {
                    std::cout << "\nFine dell'input rilevata. Ritorno al menu principale." << std::endl;
                    return;
                }
                std::cin.clear();
                std::cin.ignore(10000, '\n');
                std::cout << "Errore di input. Riprova." << std::endl;
                continue;
            }
            if (commando.empty())
                std::cout << "devi inserire il " << message[i] << std::endl;
        }

			if (i == 0)
				contacts[id_contact].add_name(commando);
			if (i == 1)
				contacts[id_contact].add_surname(commando);
			if (i == 2)
				contacts[id_contact].add_nickname(commando);
			if (i == 3)
			{
				while (1)
				{
					if (isNumeric(commando) != false)
					{
						contacts[id_contact].add_number(commando);
						break;
					}
					else
					{
						std::cout << "il valore deve essere numerico" << std::endl;
						std::cout << "Inserisci il " << message[i] << std::endl;
						std::cout << "->";
						std::getline(std::cin, commando);
					}
				}
			}
			if (i == 4)
				contacts[id_contact].add_secret(commando);
			commando = "";
		}


}

void Phonebook::print(int id)
{
	std::string message[5] = {"nome: ", "cognome: ", "nickname: ", "numero: ", "segreto: "};

	for(int i = 0; i < 5; i++)
		std::cout << message[i]<< contacts[id].get(i) << std::endl;
}

void Phonebook::cout_8(std::string get)
{
	int differenza = 0;

	if (get.size() >= 8)
	{
		
		std::cout << "| " << get.substr(0, 7) << ". ";
	}
	else if (get.size() < 8)
	{
		differenza = 8 - get.size();
		std::cout << "| " << get;
		for (int i = 0; i <= differenza; i++)
		{
			std::cout << " ";
		}
	}
}

void Phonebook::search()
{
	int number = 0;
	std::string input;

	std::cout << "+----------+----------+----------+----------+----------+----------+" << std::endl;
	std::cout << "|  index   |  f. name |  l. name | nickname |  number  +  secret  +" << std::endl;
	std::cout << "+----------+----------+----------+----------+----------+----------+" << std::endl;
	for (int select = 0; select < 8; select++)
	{
		std::cout << "|    " << (select + 1) << "     ";
		for (int i = 0; i < 5; i++)
		{
			cout_8(contacts[select].get(i));
		}
		std::cout << "|" << std::endl;
	}
	

	std::cout << "+----------+----------+----------+----------+----------+----------+" << std::endl;
	
	  while (true) {
        std::cout << "\nSeleziona un contatto da 1 a 8 (0 per uscire)" << std::endl;
        std::cout << "->";
        if (!std::getline(std::cin, input))
        {
            if (std::cin.eof()) {
                std::cout << "\nFine dell'input rilevata. Ritorno al menu principale." << std::endl;
                std::cin.clear();
                return;
            }
            std::cin.clear();
            std::cin.ignore(10000, '\n');
            std::cout << "Errore di input. Riprova." << std::endl;
            continue;
        }

        if (input.empty()) {
            continue;
        }


        number = 0;
        for (size_t i = 0; i < input.length(); ++i) {
            if (input[i] >= '0' && input[i] <= '9') {
                number = number * 10 + (input[i] - '0');
            } else {
                number = -1; 
                break;
            }
        }

        if (number == -1) {
            std::cout << "Errore: per favore inserisci un numero valido.\n";
        } else if (number >= 1 && number <= 8) {
            print(number - 1);
        } else if (number == 0) {
            break;
        } else {
            std::cout << "Inserisci un numero compreso tra 1 e 8" << std::endl;
        }
    }
}
/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   phonebook.hpp                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/06/26 15:18:53 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/07/02 23:00:46 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */


#ifndef PHONEBOOK_HPP
# define PHONEBOOK_HPP
# include <iostream>
# include <istream>
# include "contact.hpp"
#include <limits.h> 

class Phonebook
{

    public:
        Phonebook();
        bool isNumeric(const std::string& str);
        void manage();
        void add(int &id_contact);
        void search();
        void cout_8(std::string get);
        void print(int id);

    private:
        int id_contact;
        Contact contacts[8];

};


#endif
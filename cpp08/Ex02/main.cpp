#include "Bureaucrat.hpp"
#include "ShrubberyCreationForm.hpp"
#include "RobotomyRequestForm.hpp"
#include "PresidentialPardonForm.hpp"
#include <iostream>
#include <string>
#include <cstdlib>

void printSeparator() {
    std::cout << "\n========================================\n\n";
}

int main() {
    std::string bName, fTarget;
    int bGrade, formChoice;
    char modifyGrade;

    try {
        printSeparator();
        std::cout << "=== CREAZIONE BUREAUCRATE ===" << std::endl;
        std::cout << "Nome: ";
        std::getline(std::cin, bName);
        std::cout << "Grado (1-150): ";
        std::cin >> bGrade;
        std::cin.ignore();

        Bureaucrat b(bName, bGrade);
        std::cout << "\nBurocrate creato: " << b << std::endl;

        printSeparator();
        std::cout << "=== SELEZIONA TIPO FORM ===" << std::endl;
        std::cout << "1. Shrubbery Creation (Firma:145, Esec:137)\n";
        std::cout << "2. Robotomy Request (Firma:72, Esec:45)\n";
        std::cout << "3. Presidential Pardon (Firma:25, Esec:5)\n";
        std::cout << "Scelta: ";
        std::cin >> formChoice;
        std::cin.ignore();

        AForm* form = NULL;
        printSeparator();
        std::cout << "=== PARAMETRI FORM ===" << std::endl;
        std::cout << "Target: ";
        std::getline(std::cin, fTarget);

        switch(formChoice) {
            case 1:
                form = new ShrubberyCreationForm(fTarget);
                break;
            case 2:
                form = new RobotomyRequestForm(fTarget);
                break;
            case 3:
                form = new PresidentialPardonForm(fTarget);
                break;
            default:
                throw std::runtime_error("Scelta non valida!");
        }
        std::cout << "\nForm creato: " << *form << std::endl;

        printSeparator();
        std::cout << "=== MODIFICA GRADO BUREAUCRATE ===" << std::endl;
        std::cout << "Attuale grado: " << b.getGrade() << std::endl;
        std::cout << "Modificare? (s/n): ";
        std::cin >> modifyGrade;
        std::cin.ignore();

        if(tolower(modifyGrade) == 's') {
            char operation;
            std::cout << "[I]ncremento o [D]ecremento? ";
            std::cin >> operation;
            std::cin.ignore();

            try {
                if(toupper(operation) == 'I') {
                    b.incrementGrade();
                    std::cout << "Nuovo grado: " << b.getGrade() << std::endl;
                }
                else if(toupper(operation) == 'D') {
                    b.decrementGrade();
                    std::cout << "Nuovo grado: " << b.getGrade() << std::endl;
                }
            }
            catch(const std::exception& e) {
                std::cout << "Errore modifica: " << e.what() << std::endl;
            }
        }

        printSeparator();
        try {
            std::cout << "=== TENTATIVO FIRMA ===" << std::endl;
            b.signForm(*form);
            std::cout << "\nStato form: " << *form << std::endl;
            
            std::cout << "\n=== TENTATIVO ESECUZIONE ===" << std::endl;
            b.executeForm(*form);
        }
        catch(const std::exception& e) {
            std::cout << "Errore: " << e.what() << std::endl;
        }

        delete form;
    }
    catch(const std::exception& e) {
        std::cout << "\n!!! ERRORE CRITICO !!!\nMotivo: " << e.what() << std::endl;
    }

    return 0;
}